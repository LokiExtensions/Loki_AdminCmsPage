<?php declare(strict_types=1);

namespace Loki\AdminCmsPage\Test\Integration\Controller\Adminhtml\Index;

use Magento\Cms\Api\PageRepositoryInterface;
use Loki\AdminCmsPage\Test\Fixture\Page as PageFixture;
use Magento\Framework\Acl\Builder;
use Magento\TestFramework\Fixture\AppArea;
use Magento\TestFramework\Fixture\AppIsolation;
use Magento\TestFramework\Fixture\DataFixture;
use Magento\TestFramework\Fixture\DataFixtureStorageManager;
use Magento\TestFramework\Fixture\DbIsolation;
use Magento\TestFramework\TestCase\AbstractBackendController;

#[AppArea('adminhtml')]
#[AppIsolation(true)]
class AuthorizationTest extends AbstractBackendController
{
    protected function setUp(): void
    {
        parent::setUp();
        $this->resource = 'Magento_Cms::page';
        $this->uri = 'backend/loki_cms_page/index/index';
    }

    public function testReaderCanOpenGridWithoutSavePermission(): void
    {
        $this->deny('Magento_Cms::save');
        $this->dispatch($this->uri);

        $this->assertSame(200, $this->getResponse()->getHttpResponseCode());
        $this->assertStringContainsString('cms_page_listing', (string)$this->getResponse()->getBody());
    }

    public function testReaderCannotOpenAuthoringForm(): void
    {
        $this->deny('Magento_Cms::save');
        $this->dispatch('backend/loki_cms_page/index/form');

        $this->assertSame(403, $this->getResponse()->getHttpResponseCode());
        $this->assertStringNotContainsString('data-name="identifier"', (string)$this->getResponse()->getBody());
    }

    public function testAjaxCannotBypassGridPermission(): void
    {
        $this->deny('Magento_Cms::page');
        $this->getRequest()->setParam('isAjax', 'true');
        $this->getRequest()->getHeaders()->addHeaderLine('X-Requested-With', 'XMLHttpRequest');
        $this->dispatch($this->uri);

        $this->assertSame(403, $this->getResponse()->getHttpResponseCode());
        $this->assertStringNotContainsString('data-column="title"', (string)$this->getResponse()->getBody());
    }

    #[DbIsolation(true)]
    #[DataFixture(PageFixture::class, ['identifier' => 'loki-editor-no-delete'], 'page')]
    public function testEditorWithoutDeletePermissionCanEditButCannotSeeDeleteAction(): void
    {
        $this->deny('Magento_Cms::page_delete');
        $page = DataFixtureStorageManager::getStorage()->get('page');
        $this->dispatch('backend/loki_cms_page/index/form/page_id/'.$page->getId());

        $this->assertSame(200, $this->getResponse()->getHttpResponseCode());
        $body = html_entity_decode(str_replace('\\/', '/', (string)$this->getResponse()->getBody()));
        $this->assertStringContainsString('data-name="identifier"', $body);
        $this->assertStringNotContainsString('/cms/page/delete/', $body);
    }

    #[DbIsolation(true)]
    #[DataFixture(PageFixture::class, ['title' => 'Protected original', 'identifier' => 'loki-reader-write'], 'page')]
    public function testReaderCannotWriteThroughNativeSaveEndpoint(): void
    {
        $this->deny('Magento_Cms::save');
        $page = DataFixtureStorageManager::getStorage()->get('page');
        $this->getRequest()->setMethod('POST');
        $this->getRequest()->setPostValue([
            'page_id' => $page->getId(),
            'title' => 'Unauthorized replacement',
            'identifier' => $page->getIdentifier(),
            'stores' => [0],
        ]);
        $this->dispatch('backend/cms/page/save/page_id/'.$page->getId());

        $this->assertSame(403, $this->getResponse()->getHttpResponseCode());
        $saved = $this->_objectManager->create(PageRepositoryInterface::class)->getById($page->getId());
        $this->assertSame('Protected original', $saved->getTitle());
    }

    #[DbIsolation(true)]
    #[DataFixture(PageFixture::class, ['identifier' => 'loki-editor-delete'], 'page')]
    public function testEditorCannotDeleteThroughNativeEndpoint(): void
    {
        $this->deny('Magento_Cms::page_delete');
        $page = DataFixtureStorageManager::getStorage()->get('page');
        $this->getRequest()->setMethod('POST');
        $this->dispatch('backend/cms/page/delete/page_id/'.$page->getId());

        $this->assertSame(403, $this->getResponse()->getHttpResponseCode());
        $saved = $this->_objectManager->create(PageRepositoryInterface::class)->getById($page->getId());
        $this->assertSame((int)$page->getId(), (int)$saved->getId());
    }

    private function deny(string $resource): void
    {
        $this->_objectManager->get(Builder::class)->getAcl()->deny($this->_auth->getUser()->getRoles(), $resource);
    }
}
