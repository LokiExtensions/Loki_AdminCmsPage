<?php declare(strict_types=1);

namespace Loki\AdminCmsPage\Test\Integration\Controller\Adminhtml\Index;

use Loki\AdminCmsPage\Test\Fixture\Page as PageFixture;
use Magento\Framework\View\Element\AbstractBlock;
use Magento\Framework\View\LayoutInterface;
use Magento\TestFramework\Fixture\DataFixture;
use Magento\TestFramework\Fixture\DbIsolation;
use Magento\TestFramework\TestCase\AbstractBackendController;

/**
 * @magentoAppArea adminhtml
 */
class IndexTest extends AbstractBackendController
{
    protected function setUp(): void
    {
        parent::setUp();
        $this->resource = 'Magento_Cms::page';
        $this->uri = 'backend/loki_cms_page/index/index';
    }

    #[DbIsolation(true)]
    #[DataFixture(PageFixture::class, ['title' => 'Loki grid fixture page'], 'page')]
    public function testGridRendersTheRowsAndFeaturesOfCmsPageListing(): void
    {
        $this->dispatch($this->uri);

        $this->assertSame(200, $this->getResponse()->getHttpResponseCode());
        $body = (string)$this->getResponse()->getBody();

        $block = $this->_objectManager->get(LayoutInterface::class)->getBlock('loki_cms_page.grid');
        $this->assertInstanceOf(AbstractBlock::class, $block);
        $this->assertSame('cms_page_listing', $block->getData('ui_component'));
        $this->assertSame('Magento_Cms::page', $block->getData('acl_resource'));

        $this->assertStringContainsString('Loki grid fixture page', $body);
        $this->assertStringContainsString('Add New Page', $body);
        $this->assertStringContainsString('cms/page/massDelete', $body);
        $this->assertStringContainsString('cms/page/massDisable', $body);
        $this->assertStringContainsString('name="namespace" value="cms_page_listing"', $body);
        $this->assertStringContainsString('loki_cms_page/index/form/page_id/', $body);
        $this->assertStringContainsString('cms/page/delete/page_id/', $body);
        $this->assertStringContainsString('cms/page/inlineEdit', $body);
        $this->assertMatchesRegularExpression('/data-column="title"[^>]*@click\.prevent="sortColumn"/s', $body);
        $this->assertDoesNotMatchRegularExpression('/data-column="store_id"[^>]*@click\.prevent="sortColumn"/s', $body);
    }

}
