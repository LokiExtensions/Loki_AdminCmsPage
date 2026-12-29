<?php declare(strict_types=1);

namespace Loki\AdminCmsPage\Test\Integration\Controller\Adminhtml\Index;

use Loki\AdminCmsPage\Test\Fixture\Page as PageFixture;
use Magento\TestFramework\Fixture\DataFixture;
use Magento\TestFramework\Fixture\DataFixtureStorageManager;
use Magento\TestFramework\Fixture\DbIsolation;
use Magento\TestFramework\TestCase\AbstractBackendController;

/**
 * @magentoAppArea adminhtml
 */
class FormTest extends AbstractBackendController
{
    protected function setUp(): void
    {
        parent::setUp();
        $this->resource = 'Magento_Cms::save';
        $this->uri = 'backend/loki_cms_page/index/form';
    }

    #[DbIsolation(true)]
    #[DataFixture(PageFixture::class, ['title' => 'Loki form fixture page', 'identifier' => 'loki-form-fixture'], 'page')]
    public function testFormRendersTheFieldsAndButtonsOfCmsPageForm(): void
    {
        $page = DataFixtureStorageManager::getStorage()->get('page');
        $this->dispatch($this->uri.'/page_id/'.$page->getId());

        $this->assertSame(200, $this->getResponse()->getHttpResponseCode());
        $body = (string)$this->getResponse()->getBody();
        $this->assertStringContainsString('LokiAdminUiFormComponent', $body);
        $this->assertStringContainsString('Loki form fixture page', $body);
        $this->assertStringContainsString('data-name="identifier"', $body);
        $this->assertStringContainsString('Search Engine Optimization', $body);
        $this->assertStringContainsString('Save &amp; Duplicate', $body);
        $this->assertStringContainsString('/cms/page/delete/page_id/'.$page->getId().'/', $body);
        $this->assertStringContainsString('/cms/page/save/', str_replace('\\/', '/', html_entity_decode($body)));
    }

    public function testNewPageFormHasNoDeleteButton(): void
    {
        $this->dispatch($this->uri);

        $this->assertSame(200, $this->getResponse()->getHttpResponseCode());
        $body = (string)$this->getResponse()->getBody();
        $this->assertStringContainsString('data-name="title"', $body);
        $this->assertStringNotContainsString('Delete Page', $body);
    }

    public function testMissingPageRedirectsToTheGrid(): void
    {
        $this->dispatch($this->uri.'/page_id/999999');

        $this->assertRedirect($this->stringContains('loki_cms_page/index/index'));
        $this->assertSessionMessages($this->containsEqual('This page no longer exists.'));
    }
}
