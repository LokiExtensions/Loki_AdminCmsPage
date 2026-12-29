<?php declare(strict_types=1);

namespace Loki\AdminCmsPage\Test\Integration\Controller\Adminhtml\Index;

use Magento\Cms\Api\PageRepositoryInterface;
use Loki\AdminCmsPage\Test\Fixture\Page as PageFixture;
use Magento\Framework\App\Request\DataPersistorInterface;
use Magento\Framework\Message\MessageInterface;
use Magento\Store\Model\StoreManagerInterface;
use Magento\TestFramework\Fixture\AppArea;
use Magento\TestFramework\Fixture\DataFixture;
use Magento\TestFramework\Fixture\DataFixtureStorageManager;
use Magento\TestFramework\Fixture\DbIsolation;
use Magento\TestFramework\TestCase\AbstractBackendController;

#[AppArea('adminhtml')]
class NativeSaveTest extends AbstractBackendController
{
    protected function setUp(): void
    {
        parent::setUp();
        $this->resource = 'Magento_Cms::save';
        $this->uri = 'backend/cms/page/save';
        $this->httpMethod = 'POST';
        $this->_objectManager->get(DataPersistorInterface::class)->clear('cms_page');
    }

    protected function tearDown(): void
    {
        $this->_objectManager->get(DataPersistorInterface::class)->clear('cms_page');
        parent::tearDown();
    }

    #[DbIsolation(true)]
    #[DataFixture(PageFixture::class, ['title' => 'Original title', 'identifier' => 'loki-invalid-form-key'], 'page')]
    public function testInvalidFormKeyCannotChangePage(): void
    {
        $page = DataFixtureStorageManager::getStorage()->get('page');
        $this->postPage($page->getData(), [
            'title' => 'Rejected title',
            'form_key' => 'deliberately-invalid-form-key',
        ]);

        $this->assertRedirect();
        $this->assertSessionMessages($this->logicalNot($this->isEmpty()), MessageInterface::TYPE_ERROR);
        $saved = $this->_objectManager->create(PageRepositoryInterface::class)->getById($page->getId());
        $this->assertSame('Original title', $saved->getTitle());
        $this->assertEmpty($this->_objectManager->get(DataPersistorInterface::class)->get('cms_page'));
    }

    #[DbIsolation(true)]
    #[DataFixture(PageFixture::class, ['identifier' => 'loki-existing-identifier'], 'existing')]
    #[DataFixture(PageFixture::class, ['identifier' => 'loki-editable-identifier'], 'page')]
    public function testDuplicateIdentifierPreservesStoredPageAndRetainsSubmittedInput(): void
    {
        $page = DataFixtureStorageManager::getStorage()->get('page');
        $this->postPage($page->getData(), [
            'identifier' => 'loki-existing-identifier',
            'title' => 'Unsaved author title',
            'content' => '<p>Unsaved author content</p>',
        ]);

        $this->assertRedirect($this->stringContains('/edit/'));
        $this->assertSessionMessages($this->logicalNot($this->isEmpty()), MessageInterface::TYPE_ERROR);
        $saved = $this->_objectManager->create(PageRepositoryInterface::class)->getById($page->getId());
        $this->assertSame('loki-editable-identifier', $saved->getIdentifier());
        $this->assertNotSame('Unsaved author title', $saved->getTitle());
        $retained = $this->_objectManager->get(DataPersistorInterface::class)->get('cms_page');
        $this->assertSame('Unsaved author title', $retained['title']);
        $this->assertSame('<p>Unsaved author content</p>', $retained['content']);
        $this->assertSame('loki-existing-identifier', $retained['identifier']);
    }

    #[DbIsolation(true)]
    #[DataFixture(PageFixture::class, ['identifier' => 'loki-valid-url-key'], 'page')]
    public function testInvalidIdentifierIsRejectedWithoutDiscardingAuthorInput(): void
    {
        $page = DataFixtureStorageManager::getStorage()->get('page');
        $this->postPage($page->getData(), [
            'identifier' => '123456789',
            'title' => 'Retained after validation',
        ]);

        $this->assertRedirect($this->stringContains('/edit/'));
        $this->assertSessionMessages($this->logicalNot($this->isEmpty()), MessageInterface::TYPE_ERROR);
        $saved = $this->_objectManager->create(PageRepositoryInterface::class)->getById($page->getId());
        $this->assertSame('loki-valid-url-key', $saved->getIdentifier());
        $retained = $this->_objectManager->get(DataPersistorInterface::class)->get('cms_page');
        $this->assertSame('123456789', $retained['identifier']);
        $this->assertSame('Retained after validation', $retained['title']);
    }

    #[DbIsolation(true)]
    #[DataFixture(PageFixture::class, ['identifier' => 'loki-store-design'], 'page')]
    public function testNativeSavePersistsStoreAssignmentAndScheduledDesign(): void
    {
        $page = DataFixtureStorageManager::getStorage()->get('page');
        $stores = $this->_objectManager->get(StoreManagerInterface::class)->getStores();
        $store = reset($stores);
        $this->assertNotFalse($store);
        $storeId = (int)$store->getId();
        $this->postPage($page->getData(), [
            'title' => 'Scheduled design page',
            'stores' => [$storeId],
            'page_layout' => '1column',
            'custom_root_template' => '2columns-left',
            'custom_theme_from' => '2030-01-02',
            'custom_theme_to' => '2030-01-09',
        ]);

        $this->assertSessionMessages($this->containsEqual('You saved the page.'));
        $saved = $this->_objectManager->create(PageRepositoryInterface::class)->getById($page->getId());
        $this->assertSame('Scheduled design page', $saved->getTitle());
        $this->assertSame([$storeId], array_map('intval', $saved->getStores()));
        $this->assertSame('1column', $saved->getPageLayout());
        $this->assertSame('2columns-left', $saved->getCustomRootTemplate());
        $this->assertSame('2030-01-02', substr((string)$saved->getCustomThemeFrom(), 0, 10));
        $this->assertSame('2030-01-09', substr((string)$saved->getCustomThemeTo(), 0, 10));
        $this->assertEmpty($this->_objectManager->get(DataPersistorInterface::class)->get('cms_page'));
    }

    #[DbIsolation(true)]
    #[DataFixture(PageFixture::class, ['identifier' => 'loki-content-roundtrip'], 'page')]
    public function testNativeSavePreservesPageBuilderMarkupAndDirectives(): void
    {
        $page = DataFixtureStorageManager::getStorage()->get('page');
        $content = '<div data-content-type="row" data-appearance="contained" data-element="main">'
            . '<div data-content-type="html" data-appearance="default" data-element="main">'
            . '&lt;img src="{{media url=wysiwyg/loki.png}}" alt="" /&gt;</div></div>'
            . "\n" . '<p>{{store url=""}} {{customVar code=loki}}</p>'
            . "\n" . '{{widget type="Magento\\Cms\\Block\\Widget\\Block" '
            . 'template="widget/static_block/default.phtml" block_id="1"}}';
        $this->postPage($page->getData(), [
            'title' => 'Changed title only',
            'content' => $content,
        ]);

        $this->assertSessionMessages($this->containsEqual('You saved the page.'));
        $saved = $this->_objectManager->create(PageRepositoryInterface::class)->getById($page->getId());
        $this->assertSame('Changed title only', $saved->getTitle());
        $this->assertSame($content, $saved->getContent());
    }

    private function postPage(array $page, array $changes): void
    {
        $data = array_replace([
            'page_id' => $page['page_id'],
            'title' => $page['title'],
            'identifier' => $page['identifier'],
            'content' => $page['content'] ?? '',
            'is_active' => '1',
            'page_layout' => '1column',
            'stores' => [0],
        ], $changes);
        $this->getRequest()->setMethod('POST');
        $this->getRequest()->setPostValue($data);
        $this->getRequest()->setParams($data);
        $this->dispatch($this->uri);
    }
}
